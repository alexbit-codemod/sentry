import {Flex, type FlexProps} from '@sentry/scraps/layout/flex';

export function WidgetToolbar(props: FlexProps<'div'>) {
  return <Flex gap="xs" {...props} />;
}
