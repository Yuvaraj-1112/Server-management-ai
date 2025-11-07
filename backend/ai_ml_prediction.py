import pandas as pd
import datetime
import pytz
from prometheus_api_client import PrometheusConnect
from prophet import Prophet
from sklearn.ensemble import IsolationForest
import json

# -----------------------------
# Configuration
# -----------------------------
PROMETHEUS_URL = "http://localhost:9090"
STEP = "60s"  # Data granularity
FORECAST_PERIOD_MIN = 60  # Forecast next 60 minutes
IST = pytz.timezone("Asia/Kolkata")

# Metrics to fetch
METRICS = {
    "cpu": "windows_cpu_time_total",
    "memory": "windows_memory_physical_total_bytes - windows_memory_physical_free_bytes",
    "network_recv": "windows_net_bytes_received_total",
    "network_sent": "windows_net_bytes_sent_total",
}

# -----------------------------
# Helper Functions
# -----------------------------
def fetch_metric(prom, metric_query, hours=24):
    """Fetch metric data from Prometheus and return DataFrame"""
    end_time = datetime.datetime.now(datetime.timezone.utc)
    start_time = end_time - datetime.timedelta(hours=hours)
    data = prom.custom_query_range(
        query=metric_query, start_time=start_time, end_time=end_time, step=STEP
    )
    if not data:
        return pd.DataFrame(columns=["timestamp", "value"])

    frames = []
    for metric in data:
        metric_values = metric["values"]
        df = pd.DataFrame(metric_values, columns=["timestamp", "value"])
        df["timestamp"] = pd.to_datetime(df["timestamp"], unit="s", errors="coerce")
        df["timestamp"] = df["timestamp"].dt.tz_localize("UTC").dt.tz_convert(IST)
        df["value"] = pd.to_numeric(df["value"], errors="coerce")
        df = df.dropna(subset=["timestamp", "value"])
        frames.append(df)
    return pd.concat(frames).sort_values("timestamp")


def forecast_metric(df, periods=FORECAST_PERIOD_MIN):
    """Forecast metric using Prophet (handles timezone correctly)"""
    if df.empty:
        return pd.DataFrame()

    # Prophet requires timezone-naive timestamps
    df_prophet = df.rename(columns={"timestamp": "ds", "value": "y"}).copy()
    df_prophet["ds"] = pd.to_datetime(df_prophet["ds"]).dt.tz_localize(None)

    model = Prophet(daily_seasonality=True)
    model.fit(df_prophet)

    future = model.make_future_dataframe(periods=periods, freq="min")
    forecast = model.predict(future)

    # Convert forecast timestamps back to IST
    forecast["ds"] = pd.to_datetime(forecast["ds"]).dt.tz_localize("UTC").dt.tz_convert(IST)

    return forecast[["ds", "yhat"]]


def detect_anomalies(df):
    """Detect anomalies using Isolation Forest"""
    if df.empty or len(df) < 5:
        df["anomaly"] = []
        return df

    iso = IsolationForest(contamination=0.01, random_state=42)
    df["anomaly"] = iso.fit_predict(df[["value"]])
    return df


# -----------------------------
# Main Module
# -----------------------------
def run_prediction():
    prom = PrometheusConnect(url=PROMETHEUS_URL, disable_ssl=True)
    result = {}

    for key, metric in METRICS.items():
        print(f"Processing metric: {key}...")
        df = fetch_metric(prom, metric)
        anomalies = detect_anomalies(df)
        forecast = forecast_metric(df)

        result[key] = {
            "historical": df.to_dict(orient="records"),
            "forecast": forecast.to_dict(orient="records"),
            "anomalies": anomalies[anomalies["anomaly"] == -1].to_dict(orient="records"),
        }
        print(f"{key} ✅ done")

    with open("prediction_output.json", "w") as f:
        json.dump(result, f, indent=2, default=str)

    print("✅ Prediction completed. Output saved to prediction_output.json (IST timezone)")


# -----------------------------
# Entry Point
# -----------------------------
if __name__ == "__main__":
    run_prediction()
