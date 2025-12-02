import type { TimeValue, OHLC } from "./types";

export class MovingAverage {
	period: number;
	sum: number;
	pastValues: number[];

	constructor(period: number) {
		this.period = period;
		this.sum = 0;
		this.pastValues = [];
	}

	add(value: number) {
		this.sum += value;
		this.pastValues.push(value);
		this.sum -= this.pastValues.at(-this.period - 1) ?? 0;
	}

	av(): number {
		return this.sum / this.period;
	}

	static getLine(period: number, ohlc: OHLC[]): TimeValue[] {
		let sum = 0;
		const data: TimeValue[] = [];

		for (let i = 0; i < ohlc.length; i++) {
			sum += ohlc[i].close;
			if (i >= period) sum -= ohlc[i - period].close;
			if (i + 1 >= period)
				data.push({ time: ohlc[i].time, value: sum / period });
		}
		return data;
	}

	static getValueRecord(period: number, ohlc: OHLC[]): Record<string, number> {
		let sum = 0;
		const data: Record<string, number> = {};

		for (let i = 0; i < ohlc.length; i++) {
			sum += ohlc[i].close;
			if (i >= period) sum -= ohlc[i - period].close;
			if (i + 1 >= period)
				data[ohlc[i].time] = sum / period;
		}
		return data;
	}
}

export class BollingerBand {
	period: number;
	pastValues: number[];
	sigma: number;

	constructor(period: number, sigma: number) {
		this.period = period;
		this.sigma = sigma;
		this.pastValues = [];
	}

	add(value: number) {
		this.pastValues.push(value);
		while (this.pastValues.length > this.period) this.pastValues.shift();
	}

	band(): [number, number] {
		const sum = this.pastValues.reduce((p, c) => p + c, 0);
		const e = sum / this.period;
		const v =
			this.pastValues.reduce((p, c) => {
				return p + (c - e) ** 2;
			}, 0) / this.period;
		const s = Math.sqrt(v) * this.sigma;
		const value = this.pastValues.at(-1) ?? 0;
		return [value + s, value - s];
	}
}
