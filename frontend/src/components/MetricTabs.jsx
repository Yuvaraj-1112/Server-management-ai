import { useState } from "react";
import MetricChart from "./MetricChart";

export default function MetricTabs({ data }) {
  const [active, setActive] = useState(Object.keys(data)[0]);

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4 justify-center">
        {Object.keys(data).map(metric => (
          <button
            key={metric}
            onClick={() => setActive(metric)}
            className={`px-4 py-2 rounded-lg ${
              active === metric
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {metric.toUpperCase()}
          </button>
        ))}
      </div>

      <MetricChart metricData={data[active]} title={active} />
    </div>
  );
}
