import {Button} from '@sentry/scraps/button/button';
import {LinkButton} from '@sentry/scraps/button/linkButton';
import {Grid} from '@sentry/scraps/layout/grid';

import {useRole} from 'sentry/components/acl/useRole';
import {Confirm} from 'sentry/components/confirm';
import {hasInlineAttachmentRenderer} from 'sentry/components/events/attachmentViewers/previewAttachmentTypes';
import {IconDelete} from 'sentry/icons/iconDelete';
import {IconDownload} from 'sentry/icons/iconDownload';
import {IconShow} from 'sentry/icons/iconShow';
import {t} from 'sentry/locale';
import type {IssueAttachment} from 'sentry/types/group';
import {useOrganization} from 'sentry/utils/useOrganization';

type Props = {
  attachment: IssueAttachment;
  onDelete: () => void;
  projectSlug: string;
  onPreviewClick?: () => void;
  previewIsOpen?: boolean;
  withPreviewButton?: boolean;
};

export function EventAttachmentActions({
  attachment,
  projectSlug,
  withPreviewButton,
  previewIsOpen,
  onPreviewClick,
  onDelete,
}: Props) {
  const organization = useOrganization();
  const {hasRole: hasAttachmentRole} = useRole({role: 'attachmentsRole'});
  const url = `/api/0/projects/${organization.slug}/${projectSlug}/events/${attachment.event_id}/attachments/${attachment.id}/`;
  const hasPreview = hasInlineAttachmentRenderer(attachment);

  return (
    <Grid flow="column" align="center" gap="md">
      {withPreviewButton && (
        <Button
          size="xs"
          disabled={!hasAttachmentRole || !hasPreview}
          priority={previewIsOpen ? 'primary' : 'default'}
          icon={<IconShow />}
          onClick={onPreviewClick}
          tooltipProps={{
            title: hasAttachmentRole
              ? hasPreview
                ? undefined
                : t('This attachment cannot be previewed')
              : t('Insufficient permissions to preview attachments'),
          }}
        >
          {t('Preview')}
        </Button>
      )}
      <LinkButton
        size="xs"
        icon={<IconDownload />}
        href={hasAttachmentRole ? `${url}?download=1` : ''}
        disabled={!hasAttachmentRole}
        tooltipProps={{
          title: hasAttachmentRole
            ? t('Download')
            : t('Insufficient permissions to download attachments'),
        }}
        aria-label={t('Download')}
      />
      <Confirm
        confirmText={t('Delete')}
        message={t('Are you sure you wish to delete this file?')}
        priority="danger"
        onConfirm={onDelete}
        disabled={!hasAttachmentRole}
      >
        <Button
          size="xs"
          icon={<IconDelete />}
          aria-label={t('Delete')}
          disabled={!hasAttachmentRole}
          tooltipProps={{
            title: hasAttachmentRole
              ? t('Delete')
              : t('Insufficient permissions to delete attachments'),
          }}
        />
      </Confirm>
    </Grid>
  );
}
