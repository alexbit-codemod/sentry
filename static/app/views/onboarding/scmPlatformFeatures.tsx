import {Button} from '@sentry/scraps/button/button';
import {Flex} from '@sentry/scraps/layout/flex';
import {Heading} from '@sentry/scraps/text/heading';

import {t} from 'sentry/locale';

import type {StepProps} from './types';

export function ScmPlatformFeatures({onComplete}: StepProps) {
  return (
    <Flex direction="column" align="center" justify="center" gap="lg" flexGrow={1}>
      <Heading as="h2">{t('Platform & features')}</Heading>
      <Button priority="primary" onClick={() => onComplete()}>
        {t('Continue')}
      </Button>
    </Flex>
  );
}
