import {css} from '@emotion/react';
import styled from '@emotion/styled';

import type {InputProps} from '@sentry/scraps/input/input';
import {InputGroup} from '@sentry/scraps/input/inputGroup';

export function PercentInput({ref, ...props}: InputProps) {
  return (
    <InputGroup
      css={css`
        width: 120px;
      `}
    >
      <InputGroup.Input ref={ref} type="number" min={0} max={100} {...props} />
      <InputGroup.TrailingItems>
        <TrailingPercent>%</TrailingPercent>
      </InputGroup.TrailingItems>
    </InputGroup>
  );
}

const TrailingPercent = styled('strong')`
  padding: 0 ${p => p.theme.space['2xs']};
`;
