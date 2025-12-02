export type Row = {
	date: string;
	close: number;
	volume: number;
	open: number;
	high: number;
	low: number;
};

export type TimeValue = {
	time: string;
	value?: number;
};

export type Volume = {
	time: string;
	value: number;
	color: string;
};

export type OHLC = {
	time: string;
	close: number;
	open: number;
	high: number;
	low: number;
};

export type StockData = {
	ticker: string;
	ohlc: OHLC[];
	volume: Volume[];
};

export type TimeMap<T> = Record<string, T>;

export type Line = {
	data: TimeValue[];
	color: string;
	priceScaleId: string;
	paneIdx?: number;
};
