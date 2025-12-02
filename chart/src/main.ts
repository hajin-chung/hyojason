import {
	createChart,
	CandlestickSeries,
	type ChartOptions,
	ColorType,
	HistogramSeries,
	LineSeries,
	type ISeriesApi,
} from "lightweight-charts";
import type { Line, OHLC } from "./types";
import { getData } from "./api";
import { MovingAverage } from "./indicators";
import { upColor, downColor } from "./constants";
import { infiniteBuyLongShort } from "./predictions/infiniteBuyLongShort";
import { infiniteBuy } from "./predictions/infiniteBuy";
import { movingAverageLongShort } from "./predictions/movingAverageLongShort";

const qs = (q: string) => document.querySelector(q) as HTMLElement;
const qss = (q: string) => [...document.querySelectorAll(q)] as HTMLElement[];

function indicatorLines(ohlc: OHLC[]): Line[] {
	const ma5: Line = {
		data: MovingAverage.getLine(5, ohlc),
		priceScaleId: "right",
		color: "green",
	};
	const ma40 = {
		data: MovingAverage.getLine(40, ohlc),
		priceScaleId: "right",
		color: "orange",
	};
	const ma120 = {
		data: MovingAverage.getLine(120, ohlc),
		priceScaleId: "right",
		color: "red",
	};

	return [ma5, ma40, ma120];
}

function initChart() {
	const chartOptions = {
		grid: {
			horzLines: {
				visible: false,
			}
		},
		layout: {
			textColor: "white",
			background: { type: ColorType.Solid, color: "#121212" },
			panes: {
				separatorColor: "white",
				enableResize: true,
			},
		},
		leftPriceScale: {
			visible: false,
			autoScale: true,
			// mode: PriceScaleMode.Logarithmic,
			// mode: PriceScaleMode.IndexedTo100,
		},
		rightPriceScale: {
			visible: true,
			autoScale: true,
			// mode: PriceScaleMode.Logarithmic,
			// mode: PriceScaleMode.IndexedTo100,
		},
		crosshair: {
			// mode: 0, // CrosshairMode.Normal
		},
	} as ChartOptions;
	const chart = createChart(qs("#chart"), chartOptions);
	return chart;
}

async function main() {
	const chart = initChart();

	const short = await getData("psq");
	const shortSeries = chart.addSeries(
		CandlestickSeries,
		{
			upColor,
			downColor,
			borderVisible: false,
			wickUpColor: "#26a69a",
			wickDownColor: "#ef5350",
		},
		0,
	);
	shortSeries.setData(short.ohlc);

	const long = await getData("tqqq");
	const longSeries = chart.addSeries(
		CandlestickSeries,
		{
			upColor,
			downColor,
			borderVisible: false,
			wickUpColor: "#26a69a",
			wickDownColor: "#ef5350",
		},
		1,
	);
	longSeries.setData(long.ohlc);

	const lineSeriesList: ISeriesApi<"Line">[] = [];

	const lines = indicatorLines(long.ohlc);
	lines.forEach((line) => {
		const lineSeries = chart.addSeries(
			LineSeries,
			{
				color: line.color,
				priceScaleId: line.priceScaleId,
				lineWidth: 2,
			},
			1,
		);
		lineSeries.setData(line.data);
		lineSeriesList.push(lineSeries);
	});

	// const predictions = infiniteBuy(long);
	// const predictions = infiniteBuyLongShort(long, short);
	const predictions = movingAverageLongShort(long, short);
	predictions.forEach((pred) => {
		pred.data = pred.data.filter(({ value }) => !Number.isNaN(value));
		try {
			const predictionSeries = chart.addSeries(
				LineSeries,
				{
					color: pred.color,
					priceScaleId: pred.priceScaleId,
					lineWidth: 2,
				},
				pred.paneIdx,
			);
			predictionSeries.setData(pred.data);
			lineSeriesList.push(predictionSeries);
		} catch (e) {
			console.error(e);
		}
	});

	lineSeriesList.forEach((ls, i) => {
		const color = ls.options().color;
		qs("#controls").innerHTML += `<button 
			class="line-toggle"
			data-idx="${i}"
			style="width: 100%; height: 24px; border: none; border-radius: 5px; background-color: ${color}"
		></button>`;
	});

	qss(".line-toggle").forEach((lt) => {
		console.log(lt);
		if (!lt.dataset.idx) return;

		const ls = lineSeriesList.at(parseInt(lt.dataset.idx));
		if (!ls) return;

		lt.onclick = () => {
			ls.applyOptions({ visible: !ls.options().visible });
		};
	});

	const volumeSeries = chart.addSeries(
		HistogramSeries,
		{
			priceFormat: {
				type: "volume",
			},
			priceScaleId: "",
		},
		3,
	);
	volumeSeries.setData(long.volume);
	volumeSeries.applyOptions({visible: false});
}

main().catch((e) => console.error(e));
