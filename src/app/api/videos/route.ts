import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Serve the analyzed video data from the search API results
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic') || '';

    // Fetch search data to get video results
    const searchResp = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/search?topic=${encodeURIComponent(topic)}`);
    const searchData = await searchResp.json();

    if (!searchData?.youtube || searchData.youtube.length === 0) {
      return NextResponse.json({
        videos: [],
        topic,
        message: 'No videos found for this topic.',
      });
    }

    return NextResponse.json({
      videos: searchData.youtube,
      topic,
      source: 'YouTube search via scraping',
    });
  } catch (e) {
    console.error('Videos API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}