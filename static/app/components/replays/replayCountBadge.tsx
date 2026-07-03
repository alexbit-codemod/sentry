import {Badge} from '@sentry/scraps/badge/badge';

export function ReplayCountBadge({count}: {count: undefined | number}) {
  const display = count && count > 50 ? '50+' : (count ?? null);
  return <Badge variant="muted">{display}</Badge>;
}
