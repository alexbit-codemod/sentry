import styled from '@emotion/styled';

import Missing from 'sentry-images/missing.png';

import {Flex} from '@sentry/scraps/layout/flex';
import {Heading} from '@sentry/scraps/text/heading';
import {Text} from '@sentry/scraps/text/text';

interface BuildErrorProps {
  message: string;
  title: string;
  children?: React.ReactNode;
}

export function BuildError({title, message, children}: BuildErrorProps) {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      gap="xl"
      padding="md"
      minHeight="60vh"
    >
      <Flex maxWidth="500px" direction="column" align="center" gap="md" padding="md">
        <AlertImage src={Missing} alt="Error image" />
        <Heading as="h2" align="center">
          {title}
        </Heading>
        <Text align="center">{message}</Text>
      </Flex>
      {children}
    </Flex>
  );
}

const AlertImage = styled('img')`
  height: 200px;
`;
