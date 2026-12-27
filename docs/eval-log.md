# Eval log

- 2026-12-27: INT-14 failed after city isolation was enforced because its eggetarian test profile was in Bengaluru while D0056 belongs to Delhi. The eval reported an MCP error while trying to continue the now-blocked order flow. Updated the fixture city to Delhi so it continues to test the allowed egg-dish path within the user's city. No product behavior changed for this fix.
