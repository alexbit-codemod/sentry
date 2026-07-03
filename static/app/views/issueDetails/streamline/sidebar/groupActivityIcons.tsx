import styled from '@emotion/styled';

import {SentryAppAvatar} from '@sentry/scraps/avatar/sentryAppAvatar';
import {UserAvatar} from '@sentry/scraps/avatar/userAvatar';

import {IconCellSignal} from 'sentry/components/badge/iconCellSignal';
import {IconAdd} from 'sentry/icons/iconAdd';
import {IconAsana} from 'sentry/icons/iconAsana';
import {IconBitbucket} from 'sentry/icons/iconBitbucket';
import {IconChat} from 'sentry/icons/iconChat';
import {IconCheckmark} from 'sentry/icons/iconCheckmark';
import {IconClose} from 'sentry/icons/iconClose';
import {IconCommit} from 'sentry/icons/iconCommit';
import {IconDelete} from 'sentry/icons/iconDelete';
import {IconFire} from 'sentry/icons/iconFire';
import {IconFlag} from 'sentry/icons/iconFlag';
import {IconGithub} from 'sentry/icons/iconGithub';
import {IconGitlab} from 'sentry/icons/iconGitlab';
import {IconGlobe} from 'sentry/icons/iconGlobe';
import {IconGraph} from 'sentry/icons/iconGraph';
import {IconJira} from 'sentry/icons/iconJira';
import {IconLock} from 'sentry/icons/iconLock';
import {IconMute} from 'sentry/icons/iconMute';
import {IconNext} from 'sentry/icons/iconNext';
import {IconPlay} from 'sentry/icons/iconPlay';
import {IconPrevious} from 'sentry/icons/iconPrevious';
import {IconRefresh} from 'sentry/icons/iconRefresh';
import {IconUnsubscribed} from 'sentry/icons/iconUnsubscribed';
import {IconUser} from 'sentry/icons/iconUser';
import type {
  GroupActivity,
  GroupActivityCreateIssue,
  GroupActivitySetPriority,
} from 'sentry/types/group';
import {GroupActivityType} from 'sentry/types/group';

interface IconWithDefaultProps {
  Component: React.ComponentType<any> | null;
  defaultProps: {locked?: boolean; type?: string};
  componentFunction?: (props: {
    data: GroupActivity['data'];
    sentry_app: GroupActivity['sentry_app'];
    user: GroupActivity['user'];
  }) => React.ComponentType<any>;
  propsFunction?: (props: any) => any;
}

export const groupActivityTypeIconMapping: Record<
  GroupActivityType,
  IconWithDefaultProps
> = {
  [GroupActivityType.NOTE]: {
    Component: IconChat,
    defaultProps: {},
    componentFunction: ({user, sentry_app}) => {
      if (sentry_app) {
        return function () {
          return <SentryAppAvatar sentryApp={sentry_app} />;
        };
      }
      return user ? () => <StyledUserAvatar user={user} /> : IconChat;
    },
  },
  [GroupActivityType.SET_RESOLVED]: {Component: IconCheckmark, defaultProps: {}},
  [GroupActivityType.SET_RESOLVED_BY_AGE]: {Component: IconCheckmark, defaultProps: {}},
  [GroupActivityType.SET_RESOLVED_IN_RELEASE]: {
    Component: IconCheckmark,
    defaultProps: {},
  },
  [GroupActivityType.SET_RESOLVED_IN_COMMIT]: {
    Component: IconCheckmark,
    defaultProps: {},
  },
  [GroupActivityType.SET_RESOLVED_IN_PULL_REQUEST]: {
    Component: IconCommit,
    defaultProps: {},
  },
  [GroupActivityType.SET_UNRESOLVED]: {Component: IconClose, defaultProps: {}},
  [GroupActivityType.SET_IGNORED]: {Component: IconMute, defaultProps: {}},
  [GroupActivityType.SET_PUBLIC]: {Component: IconGlobe, defaultProps: {}},
  [GroupActivityType.SET_PRIVATE]: {Component: IconLock, defaultProps: {locked: true}},
  [GroupActivityType.SET_REGRESSION]: {Component: IconFire, defaultProps: {}},
  [GroupActivityType.CREATE_ISSUE]: {
    Component: IconAdd,
    componentFunction: ({data}) => {
      const provider = (data as GroupActivityCreateIssue['data']).provider;
      switch (provider) {
        case 'GitHub':
          return IconGithub;
        case 'GitLab':
          return IconGitlab;
        case 'Bitbucket':
          return IconBitbucket;
        case 'Jira':
          return IconJira;
        case 'Asana':
          return IconAsana;
        default:
          return IconAdd;
      }
    },
    defaultProps: {},
  },
  [GroupActivityType.UNMERGE_SOURCE]: {Component: IconPrevious, defaultProps: {}},
  [GroupActivityType.UNMERGE_DESTINATION]: {Component: IconPrevious, defaultProps: {}},
  [GroupActivityType.FIRST_SEEN]: {Component: IconFlag, defaultProps: {}},
  [GroupActivityType.ASSIGNED]: {Component: IconUser, defaultProps: {}},
  [GroupActivityType.UNASSIGNED]: {Component: IconUnsubscribed, defaultProps: {}},
  [GroupActivityType.MERGE]: {Component: IconNext, defaultProps: {}},
  [GroupActivityType.REPROCESS]: {Component: IconRefresh, defaultProps: {}},
  [GroupActivityType.MARK_REVIEWED]: {Component: IconCheckmark, defaultProps: {}},
  [GroupActivityType.AUTO_SET_ONGOING]: {Component: IconPlay, defaultProps: {}},
  [GroupActivityType.SET_ESCALATING]: {
    Component: IconGraph,
    defaultProps: {type: 'area'},
  },
  [GroupActivityType.SET_PRIORITY]: {
    Component: IconCellSignal,
    defaultProps: {},
    propsFunction: data => {
      const {priority} = data as GroupActivitySetPriority['data'];
      switch (priority) {
        case 'high':
          return {bars: 3};
        case 'medium':
          return {bars: 2};
        case 'low':
          return {bars: 1};
        default:
          return {bars: 0};
      }
    },
  },
  [GroupActivityType.DELETED_ATTACHMENT]: {Component: IconDelete, defaultProps: {}},
};

const StyledUserAvatar = styled(UserAvatar)`
  svg {
    margin: ${p => p.theme.space['2xs']};
  }
`;
