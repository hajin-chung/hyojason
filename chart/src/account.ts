import type { TimeMap, OHLC, StockData } from "./types";

export class Account {
	budget: number;
	stock: Record<string, TimeMap<OHLC>>;
	stockPrice: Record<string, number>;
	stockCount: Record<string, number>;
	cash: number;

	constructor(budget: number, stockData: StockData[]) {
		this.budget = budget;
		this.cash = this.budget;
		this.stockPrice = {};
		this.stockCount = {};
		this.stock = {};
		stockData.forEach((stock) => {
			this.stock[stock.ticker] = {};
			this.stockPrice[stock.ticker] = 0;
			this.stockCount[stock.ticker] = 0;
			stock.ohlc.forEach((ohlc) => {
				this.stock[stock.ticker][ohlc.time] = ohlc;
			});
		});
	}

	buyStock(time: string, ticker: string, price: number, count: number) {
		const stock = this.stock[ticker];
		const ohlc = stock[time];
		const low = Math.min(ohlc.low, ohlc.high);
		const high = Math.max(ohlc.low, ohlc.high);

		if (!(low <= price && price <= high)) {
			console.error(ohlc.low, price, ohlc.high, ohlc);
			// check if price is inside range
			throw new Error("price out of bounds");
		}
		if (price * count > this.cash)
			// check if we have more cash than what we are trying to buy
			throw new Error("not enough cash");

		this.cash -= price * count;
		this.stockPrice[ticker] += price * count;
		this.stockCount[ticker] += count;
	}

	sellStock(time: string, ticker: string, price: number, count: number) {
		if (count == 0) return;

		const stock = this.stock[ticker];
		const ohlc = stock[time];

		if (price < ohlc.low) {
			price = ohlc.low;
		}

		if (!(ohlc.low <= price && price <= ohlc.high)) {
			console.error(ohlc.low, price, ohlc.high, ohlc);
			// check if price is inside range
			throw new Error("price out of bounds");
		}
		if (this.stockCount[ticker] < count)
			// check if we have more stock than what we are trying to sell
			throw new Error("not enough bought stocks");

		this.cash += price * count;
		this.stockPrice[ticker] *= 1 - count / this.stockCount[ticker];
		this.stockCount[ticker] -= count;
	}

	sellAllStock(time: string, ticker: string, price: number) {
		this.sellStock(time, ticker, price, this.stockCount[ticker]);
	}

	averageStockPrice(ticker: string) {
		if (this.stockCount[ticker] == 0) return undefined;
		return this.stockPrice[ticker] / this.stockCount[ticker];
	}

	valuation(time: string): number {
		let v = this.cash;
		Object.keys(this.stockCount).forEach((ticker) => {
			v += this.stockCount[ticker] * this.stock[ticker][time].close;
		});
		return v;
	}
}
