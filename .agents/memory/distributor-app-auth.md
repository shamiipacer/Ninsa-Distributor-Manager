---
name: Distributor App Auth & API Setup
description: How the Expo distributor app sets up auth tokens and API base URL for @workspace/api-client-react
---

## Rule
- `setBaseUrl` called at module level (outside any component) in `app/_layout.tsx` using `process.env.EXPO_PUBLIC_DOMAIN`
- `setAuthTokenGetter` called inside `AuthProvider` useEffect whenever token changes — captures token in a closure: `setAuthTokenGetter(token ? () => token : null)`
- JWT stored in AsyncStorage under key `ninsa_token`
- Distributors log in with phone + password (not email)

**Why:** The auth getter must be a closure capturing the current value, not a reference — stale closures cause all authenticated requests to fail silently.

**How to apply:** Any screen needing the current user calls `useGetMe()`. Queries needing `distributorId` pass `distributorId ? { distributorId } : undefined` and gate on the user loading.
