import { Account } from "../account";
import type { StockData, Line } from "../types";

export function infiniteBuy(
	long: StockData,
): Line[] {
	const startDate = "2020-07-04";
	const budget = 30000;
	const sellMult = 1.1;
	const div = 40;

	const account = new Account(budget, [long]);

	long.ohlc = long.ohlc.filter((r) => r.time >= startDate);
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

	let betSize = budget / div;

	time.forEach((t) => {
		// valuationLine.data.push({ time: t, value: account.valuation(t) });
		valuationLine.data.push({ time: t, value: account.valuation(t) / account.budget * 100 });
		// cashLine.data.push({ time: t, value: account.cash });
		cashLine.data.push({ time: t, value: account.cash / account.budget * 100 });
		longLine.data.push({
			time: t,
			value: account.averageStockPrice(long.ticker),
		});

		let ticker = long.ticker;

		const { high, low, close } = account.stock[ticker][t];

		// 장중 0.5회분 매수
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

	return [valuationLine, cashLine, longLine];
}
