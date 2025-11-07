import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Scatter,
} from "recharts";

// Convert timestamp to IST
const formatToIST = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function MetricChart({ title, metricData }) {
  const historical = metricData?.historical || [];
  const forecast = metricData?.forecast || [];
  const anomalies = metricData?.anomalies || [];

  const mergedData = useMemo(() => {
    const hist = historical.map((item) => ({
      timestamp: formatToIST(item.timestamp),
      value: item.value,
    }));
    const fc = forecast.map((item) => ({
      timestamp: formatToIST(item.ds),
      yhat: item.yhat,
    }));
    const anomalyPoints = anomalies.map((item) => ({
      timestamp: formatToIST(item.timestamp),
      value: item.value,
    }));
    return { hist, fc, anomalyPoints };
  }, [historical, forecast, anomalies]);

  return (
    <div className="bg-white p-4 rounded-2xl shadow-md hover:shadow-lg transition-all">
      <h2 className="text-lg font-semibold mb-3 text-center text-blue-600">
        {title}
      </h2>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(tick) => tick}
            interval="preserveStartEnd"
            angle={-30}
            textAnchor="end"
            height={50}
          />
          <YAxis />
          <Tooltip
            labelFormatter={(label) => `Time: ${label}`}
            formatter={(value) => [value?.toFixed?.(2) || value, "Value"]}
          />
          <Legend />
          {/* Historical Line */}
          {mergedData.hist.length > 0 && (
            <Line
              type="monotone"
              dataKey="value"
              data={mergedData.hist}
              stroke="#3b82f6"
              name="Historical"
              dot={false}
            />
          )}
          {/* Forecast Line */}
          {mergedData.fc.length > 0 && (
            <Line
              type="monotone"
              dataKey="yhat"
              data={mergedData.fc}
              stroke="#22c55e"
              name="Forecast"
              dot={false}
            />
          )}
          {/* Anomalies */}
          {mergedData.anomalyPoints.length > 0 && (
            <Scatter
              data={mergedData.anomalyPoints}
              fill="#ef4444"
              name="Anomalies"
              shape="circle"
              legendType="circle"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
