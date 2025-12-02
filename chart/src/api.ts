import type { StockData, Row, Volume, OHLC } from "./types";
import { upColor, downColor } from "./constants";

function formatDate(date: string) {
	const y = date.substring(6);
	const d = date.substring(3, 5);
	const m = date.substring(0, 2);
	return `${y}-${m}-${d}`;
}

export async function getData(ticker: string): Promise<StockData> {
	const res = await fetch(`/data/${ticker}.json`);
	const json = await res.json();
	// const m = ticker == "psq" ? 3 : 1;
	// const m = ticker == "psq" ? 3 : 1;
	const m = 1;
	const rows: Row[] = json.data.tradesTable.rows.map((r: any) => ({
		date: formatDate(r.date),
		close: parseFloat(r.close.replace(",", "")) * m,
		open: parseFloat(r.open.replace(",", "")) * m,
		high: parseFloat(r.high.replace(",", "")) * m,
		low: parseFloat(r.low.replace(",", "")) * m,
		volume: parseFloat(r.volume.replace(",", "")),
	}));

	const volume: Volume[] = rows
		.map((r) => ({
			time: r.date,
			value: r.volume,
			color: r.open > r.close ? upColor : downColor,
		}))
		.reverse();

	const ohlc: OHLC[] = rows
		.map((r) => ({
			time: r.date,
			open: r.open,
			close: r.close,
			high: r.high,
			low: r.low,
		}))
		.reverse();

	return { ticker, volume, ohlc };
}
