import {Grid, type GridProps} from '@sentry/scraps/layout/grid';

export function OverflowHidden(props: GridProps<'div'>) {
  return <Grid height="100%" overflow="hidden" position="relative" {...props} />;
}
