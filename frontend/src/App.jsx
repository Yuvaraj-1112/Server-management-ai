import React, { useEffect, useState } from "react";
import MetricChart from "./components/MetricChart";

export default function App() {
  const [data, setData] = useState({});

  useEffect(() => {
    fetch("http://localhost:5000/data")
      .then((res) => res.json())
      .then(setData)
      .catch(console.error);
  }, []);

  return (
    <div className="p-8 min-h-screen bg-gray-100 text-gray-800">
      <h1 className="text-3xl font-bold mb-6 text-center text-blue-600">
        Smart Server Monitoring Dashboard
      </h1>

      {Object.keys(data).length === 0 ? (
        <p className="text-center text-gray-600">Loading data...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.keys(data).map((metric) => (
            <MetricChart
              key={metric}
              title={metric}
              metricData={data[metric]}
            />
          ))}
        </div>
      )}
    </div>
  );
}
