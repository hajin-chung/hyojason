import { Account } from "../account";
import { MovingAverage } from "../indicators";
import type { StockData, Line } from "../types";

export function infiniteBuyLongShort(
	long: StockData,
	short: StockData,
): Line[] {
	const startDate = "2020-07-04";
	const switchMargin = 1.01;
	const budget = 30000;
	const sellMult = 1.1;
	const div = 40;

	const account = new Account(budget, [long, short]);

	long.ohlc = long.ohlc.filter((r) => r.time >= startDate);
	short.ohlc = short.ohlc.filter((r) => r.time >= startDate);
	const time = long.ohlc.map((r) => r.time);

	let divCnt = div;

	const valuationLine: Line = {
		data: [],
		priceScaleId: "right",
		color: "white",
		paneIdx: 2,
	};
	const cashLine: Line = {
		data: [],
		priceScaleId: "right",
		color: "purple",
		paneIdx: 2,
	};
	const longLine: Line = {
		data: [],
		priceScaleId: "right",
		color: "#ff433d",
		paneIdx: 1,
	};
	const shortLine: Line = {
		data: [],
		priceScaleId: "right",
		color: "#0068ff",
		paneIdx: 0,
	};

	const movingAverages: Record<string, MovingAverage> = {
		"5": new MovingAverage(5),
		"40": new MovingAverage(40),
		"120": new MovingAverage(120),
	};

	let prevTicker = long.ticker;
	let betSize = budget / div;

	time.forEach((t, i) => {
		Object.keys(movingAverages).forEach((k) => {
			movingAverages[k].add(account.stock[long.ticker][t].close);
		});

		if (i <= 120) return;

		// valuationLine.data.push({ time: t, value: account.valuation(t) });
		valuationLine.data.push({ time: t, value: account.valuation(t) / account.budget * 100 });
		// cashLine.data.push({ time: t, value: account.cash });
		cashLine.data.push({ time: t, value: account.cash / account.budget * 100 });
		longLine.data.push({
			time: t,
			value: account.averageStockPrice(long.ticker),
		});
		shortLine.data.push({
			time: t,
			value: account.averageStockPrice(short.ticker),
		});

		let ticker = long.ticker;
		const maShort = movingAverages["5"].av(),
			maLong = movingAverages["120"].av();

		if (Math.max(maShort, maLong) < Math.min(maShort, maLong) * switchMargin) {
			if (account.stockCount[prevTicker] > 0) {
				const close = account.stock[prevTicker][t].close;
				account.sellAllStock(t, prevTicker, close);
			}
			return;
		}

		if (maShort > maLong * switchMargin) {
			ticker = long.ticker;
		} else if (maLong > maShort * switchMargin) {
			ticker = short.ticker;
		}

		if (prevTicker != ticker) {
			const close = account.stock[prevTicker][t].close;
			account.sellAllStock(t, prevTicker, close);
			divCnt = div;
			betSize = account.cash / div;
		}

		prevTicker = ticker;
		// 장중 0.5회분 매수
		const { high, low, close } = account.stock[ticker][t];
		const mid = (high + low) / 2;

		const cnt = Math.floor(betSize / 2 / mid);
		account.buyStock(t, ticker, mid, cnt);

		// LOC 0.5회분 매수
		if (mid * sellMult > close) {
			const cnt = Math.floor(betSize / 2 / close);
			account.buyStock(t, ticker, close, cnt);
		}

		// +10%에 전량 매도
		const averageStockPrice = account.averageStockPrice(ticker);
		if (averageStockPrice && high >= averageStockPrice * sellMult) {
			account.sellAllStock(t, ticker, averageStockPrice * sellMult);
			divCnt = div;
			betSize = account.cash / div;
		}

		divCnt--;
		if (divCnt == 0) {
			account.sellAllStock(t, ticker, close);
			divCnt = div;
			betSize = account.cash / div;
		}
	});

	return [valuationLine, cashLine, shortLine, longLine];
}
