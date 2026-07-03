import {IconChevron} from 'sentry/icons/iconChevron';

export function Divider({isHover}: {isHover?: boolean}) {
  return <IconChevron variant="muted" direction={isHover ? 'down' : 'right'} size="xs" />;
}
