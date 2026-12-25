import http from 'k6/http'
import { check } from 'k6'
import { BASE_URL } from '../constants.ts'

export const options = {
  stages: [
    { duration: '2m', target: 50 },
    { duration: '10s', target: 1000 },
    { duration: '2m', target: 1000 },
    { duration: '10s', target: 50 },
    { duration: '2m', target: 50 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
  },
}

export default function () {
  const response = http.get(
    `${BASE_URL}/api/search?q=keyboard`
  )


  if (response.status !== 200) {
    console.log(`Status: ${response.status}`)
  }

  check(response, {
    'status is 200': (r) => r.status === 200,
  })
}
