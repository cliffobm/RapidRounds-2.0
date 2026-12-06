// Opt-in only. Disabling capture leaves the independent journal untouched.
export const CHALLENGE_BENCHMARK_ENABLED =
  process.env.NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK === 'true'
