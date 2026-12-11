export const MARKDOWN_METADATA_SCHEMA = 'chatgpt-exporter-markdown-v1'

export const MARKDOWN_CONVERSATION_METADATA_FIELDS = [
    'schema',
    'conversation_id',
    'title',
    'project_id',
    'project_name',
    'source',
    'model',
    'model_name',
    'create_time',
    'update_time',
] as const

export const MARKDOWN_MESSAGE_METADATA_FIELDS = [
    'index',
    'id',
    'role',
    'author',
    'model_slug',
    'content_type',
    'create_time',
    'update_time',
    'recipient',
    'status',
] as const

export type MarkdownConversationMetadataField = typeof MARKDOWN_CONVERSATION_METADATA_FIELDS[number]
export type MarkdownMessageMetadataField = typeof MARKDOWN_MESSAGE_METADATA_FIELDS[number]

export const DEFAULT_MARKDOWN_CONVERSATION_METADATA_FIELDS: MarkdownConversationMetadataField[] = [
    'schema',
    'conversation_id',
    'title',
    'project_id',
    'project_name',
    'source',
    'create_time',
    'update_time',
]

export const DEFAULT_MARKDOWN_MESSAGE_METADATA_FIELDS: MarkdownMessageMetadataField[] = [
    'index',
    'id',
    'role',
    'author',
    'model_slug',
    'content_type',
    'create_time',
    'update_time',
]
