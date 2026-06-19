---
name: Orval-generated hook calling conventions
description: How to call query vs mutation hooks generated from OpenAPI spec
---

## Query hooks — take bare positional params
```ts
useGetUser(userId: number)
useGetUserInvestigation(userId: number)
useGetUserRiskTimeline(userId: number)
```

## Mutation hooks — take object params in mutate()
```ts
block({ userId }, { onSuccess: () => refetch() })   // useBlockUser
unblock({ userId }, ...)                              // useUnblockUser
freeze({ userId }, ...)                               // useFreezeUser
resolve({ alertId }, ...)                             // useResolveAlert
investigate({ alertId }, ...)                         // useInvestigateAlert
```

## Enum filter params need type casting
```ts
const [severity, setSeverity] = useState<GetAllAlertsSeverity | "">("");
onChange={(e) => setSeverity(e.target.value as GetAllAlertsSeverity | "")}
```

**Why:** Orval generates different signatures for queries (positional) vs mutations (object destructured). Mixing them up causes silent runtime errors or TS errors.
