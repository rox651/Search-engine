import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL } from "../constants.ts";

export const options = {
  stages: [
    { duration: "5m", target: 100 }, // ramp up to typical load
    { duration: "30m", target: 100 }, // hold steady
    { duration: "5m", target: 0 }, // ramp down
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"], // < 1% errors
    http_req_duration: ["p(95)<500", "p(99)<1000"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const baseUrl = __ENV.BASE_URL || BASE_URL;

  const res = http.get(baseUrl + "/search?q=mouse");

  if (res.status !== 200) {
    console.log(`Status: ${res.status}`)
  }

  check(res, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}
