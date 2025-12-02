import { Account } from "../account";
import { MovingAverage } from "../indicators";
import type { StockData, Line } from "../types";

type OrderType = "up" | "down";

export function movingAverageLongShort(
	long: StockData,
	short: StockData,
): Line[] {
	const startDate = "2020-07-04";
	const budget = 30000;
	const div = 10;
	const periodLong = 120;
	const periodShort = 5;
	const maLong = MovingAverage.getValueRecord(periodLong, long.ohlc);
	const maShort = MovingAverage.getValueRecord(periodShort, long.ohlc);

	const account = new Account(budget, [long, short]);

	long.ohlc = long.ohlc.filter((r) => r.time >= startDate);
	const time = long.ohlc.map((r) => r.time);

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
	const longCountLine: Line = {
		data: [],
		priceScaleId: "right",
		color: "#ff433d",
		paneIdx: 2,
	};
	const shortCountLine: Line = {
		data: [],
		priceScaleId: "right",
		color: "#0068ff",
		paneIdx: 2,
	};

	let order: OrderType = "up";
	let divCnt = div;

	time.forEach((t, i) => {
		// valuationLine.data.push({ time: t, value: account.valuation(t) });
		valuationLine.data.push({
			time: t,
			value: (account.valuation(t) / account.budget) * 100,
		});
		// cashLine.data.push({ time: t, value: account.cash });
		cashLine.data.push({
			time: t,
			value: (account.cash / account.budget) * 100,
		});
		longLine.data.push({
			time: t,
			value: account.averageStockPrice(long.ticker),
		});
		shortLine.data.push({
			time: t,
			value: account.averageStockPrice(short.ticker),
		});
		longCountLine.data.push({
			time: t,
			value: account.stockPrice[long.ticker] / account.budget * 100,
		});
		shortCountLine.data.push({
			time: t,
			value: account.stockPrice[short.ticker] / account.budget * 100,
		});

		if (i <= periodLong) return;

		const t1 = time[i - 1];
		const t2 = time[i - 2];

		// 상승 돌파시 div일간 short 전량 매도 div일간 long 전량 매수
		if (maLong[t2] > maShort[t2] && maLong[t1] < maShort[t1]) {
			divCnt = div;
			order = "up";
			console.log({ divCnt, order });
		} else if (maLong[t2] < maShort[t2] && maLong[t1] > maShort[t1]) {
			divCnt = div;
			order = "down";
			console.log({ divCnt, order });
		}

		if (divCnt == 0) return;

		const buyTicker = order === "up" ? long.ticker : short.ticker;
		const sellTicker = order === "up" ? short.ticker : long.ticker;

		const sellStockCnt = account.stockCount[sellTicker];
		const sellPrice = account.stock[sellTicker][t].close;
		account.sellStock(
			t,
			sellTicker,
			sellPrice,
			Math.ceil(sellStockCnt / divCnt),
		);

		const cash = account.cash;
		const buyPrice = account.stock[buyTicker][t].close;
		account.buyStock(
			t,
			buyTicker,
			buyPrice,
			Math.floor(cash / buyPrice / divCnt),
		);

		if (account.stock[buyTicker][t].close > account.averageStockPrice(buyTicker)! * 1.1) {
			account.sellAllStock(t, buyTicker, account.stock[buyTicker][t].close);
			divCnt = div;
		}
	});

	console.log(account);

	return [valuationLine, cashLine, longLine, shortLine, longCountLine, shortCountLine];
}
