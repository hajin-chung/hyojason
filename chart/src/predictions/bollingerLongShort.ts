import { Account } from "../account";
import { BollingerBand } from "../indicators";
import type { StockData, Line, OHLC } from "../types";

export function bollingerLongShort(long: StockData, short: StockData): Line[] {
	const startDate = "2020-07-04";
	const budget = 30000;
	const div = 40;
	const sigma = 1;
	const bollingerPeriod = 40;

	const account = new Account(budget, [long, short]);

	long.ohlc = long.ohlc.filter((r) => r.time >= startDate);
	short.ohlc = short.ohlc.filter((r) => r.time >= startDate);
	const time = long.ohlc.map((r) => r.time);

	const valuationLine: Line = {
		data: [],
		priceScaleId: "left",
		color: "black",
	};
	const cashLine: Line = { data: [], priceScaleId: "left", color: "purple" };
	const longLine: Line = { data: [], priceScaleId: "right", color: "red" };
	const shortLine: Line = {
		data: [],
		priceScaleId: "right",
		color: "blue",
		paneIdx: 1,
	};
	const bollingerLines: Line[] = [
		{
			data: [],
			priceScaleId: "right",
			color: "#ff9500",
		},
		{
			data: [],
			priceScaleId: "right",
			color: "#ff9500",
		},
	];

	const bollingerBand: BollingerBand = new BollingerBand(
		bollingerPeriod,
		sigma,
	);

	let divCnt = div;
	let betSize = budget / div;

	let prevLongOHLC: OHLC = long.ohlc[0];

	time.forEach((t, i) => {
		bollingerBand.add(account.stock[long.ticker][t].close);
		const [bandHigh, bandLow] = bollingerBand.band();
		bollingerLines[0].data.push({ time: t, value: bandHigh });
		bollingerLines[1].data.push({ time: t, value: bandLow });

		if (i < bollingerPeriod) return;

		valuationLine.data.push({ time: t, value: account.valuation(t) });
		cashLine.data.push({ time: t, value: account.cash });
		longLine.data.push({
			time: t,
			value: account.averageStockPrice(long.ticker),
		});
		shortLine.data.push({
			time: t,
			value: account.averageStockPrice(short.ticker),
		});

		const longOHLC = account.stock[long.ticker][t];
		const shortOHLC = account.stock[short.ticker][t];

		if (prevLongOHLC.close < bandLow && bandLow < longOHLC.open) {
			const shortMid = (shortOHLC.high + shortOHLC.low) / 2;
			account.sellAllStock(t, short.ticker, shortMid);
			divCnt = 40;
			betSize = account.cash / div;

			const mid = (longOHLC.high + longOHLC.low) / 2;
			const cnt = Math.floor(betSize / mid);
			account.buyStock(t, long.ticker, mid, cnt);
		}

		if (prevLongOHLC.close > bandHigh && bandHigh > longOHLC.open) {
			const longMid = (longOHLC.high + longOHLC.low) / 2;
			account.sellAllStock(t, long.ticker, longMid);
			divCnt = 40;
			betSize = account.cash / div;

			const mid = (shortOHLC.high + shortOHLC.low) / 2;
			const cnt = Math.floor(betSize / mid);
			account.buyStock(t, short.ticker, mid, cnt);
		}

		divCnt--;
	});

	return [valuationLine, cashLine, longLine, shortLine, ...bollingerLines];
}
