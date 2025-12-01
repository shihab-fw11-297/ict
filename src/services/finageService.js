
export async function getHistoricalData(symbol, timeframe, from, to) {
    try {
        const startDate = new Date(from).toISOString().split('T')[0];
        const endDate = new Date(to).toISOString().split('T')[0];
        const apiUrl = `/api/finage?symbol=${symbol}&timeframe=${timeframe}&start=${startDate}&end=${endDate}`;
        
        const response = await fetch(apiUrl);
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Failed to fetch ${timeframe} data: ${response.statusText}`);
        }
        
        const data = await response.json();
        return data.candles || [];
    } catch (error) {
        console.error(`Error fetching historical data for ${symbol} (${timeframe}):`, error);
        return null;
    }
}
