import { NextResponse } from 'next/server';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol');
  const timeframe = searchParams.get('timeframe');
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  if (!symbol || !timeframe || !start || !end) {
    return NextResponse.json({ error: 'Missing required query parameters' }, { status: 400 });
  }

  const apiKey = process.env.FINAGE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'API key not configured on server' }, { status: 500 });
  }

  // Map user-friendly timeframes to Finage API intervals
  const timeframeMap = {
    '1m': { interval: 'minute', value: 1 },
    '2m': { interval: 'minute', value: 2 },
    '3m': { interval: 'minute', value: 3 },
    '5m': { interval: 'minute', value: 5 },
    '10m': { interval: 'minute', value: 10 },
    '15m': { interval: 'minute', value: 15 },
    '30m': { interval: 'minute', value: 30 },
    '1h': { interval: 'hour', value: 1 },
    '4h': { interval: 'hour', value: 4 },
    '1D': { interval: 'day', value: 1 },
  };

  const apiTimeframe = timeframeMap[timeframe];
  if (!apiTimeframe) {
    return NextResponse.json({ error: 'Invalid timeframe' }, { status: 400 });
  }
  
  const formattedSymbol = symbol.replace(/\//g, '').toLowerCase();
  const finageUrl = `https://api.finage.co.uk/agg/forex/${formattedSymbol}/${apiTimeframe.value}/${apiTimeframe.interval}/${start}/${end}?apikey=${apiKey}&limit=40000`;
  
  console.log('Fetching Finage URL:', finageUrl);
  
  try {
    const finageResponse = await fetch(finageUrl);
    const data = await finageResponse.json();

    if (!finageResponse.ok) {
      const errorMessage = data?.error || finageResponse.statusText;
      console.error('Finage API Error:', errorMessage);
      return NextResponse.json({ error: `Finage API error: ${errorMessage}` }, { status: finageResponse.status });
    }

    const responseData = {
      candles: data.results?.map(c => ({
        time: c.t,
        open: c.o,
        high: c.h,
        low: c.l,
        close: c.c,
        volume: c.v
      })) || []
    };
    
    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Proxy Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
