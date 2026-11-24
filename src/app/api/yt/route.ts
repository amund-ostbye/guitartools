import { parseUgContent } from "@/lib/ug";

// GET /api/yt?id=<youtube-video-id>
// Henter videobeskrivelsen via YouTube Data API v3 og parser ut [ch]Akkord[/ch]
// fra den. Krever YOUTUBE_API_KEY i .env.local (server-side, aldri i klienten).
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[\w-]{11}$/.test(id)) {
    return Response.json({ error: "Ugyldig YouTube-ID." }, { status: 400 });
  }
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return Response.json(
      {
        error:
          "YOUTUBE_API_KEY mangler på serveren. Legg den i .env.local (git-ignorert) for å hente akkorder fra videobeskrivelsen.",
      },
      { status: 501 },
    );
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${id}&key=${apiKey}`,
    );
    if (!res.ok) {
      return Response.json(
        { error: `YouTube API svarte med HTTP ${res.status}.` },
        { status: 502 },
      );
    }
    const data = (await res.json()) as {
      items?: { snippet?: { title?: string; description?: string } }[];
    };
    const snippet = data.items?.[0]?.snippet;
    if (!snippet) {
      return Response.json({ error: "Fant ikke videoen." }, { status: 404 });
    }
    const sequence = parseUgContent(snippet.description ?? "");
    return Response.json({
      videoTitle: snippet.title ?? "",
      sequence,
      chords: [...new Set(sequence)],
    });
  } catch {
    return Response.json(
      { error: "Kunne ikke hente data fra YouTube API." },
      { status: 502 },
    );
  }
}
