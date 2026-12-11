import { createContext, useContext } from 'preact/compat'
import { useCallback, useMemo } from 'preact/hooks'
import type { FC } from 'preact/compat'
import {
    KEY_EXPORT_ALL_LIMIT,
    KEY_FILENAME_FORMAT,
    KEY_FILES_ENABLED,
    KEY_IMAGE_MODE,
    KEY_MARKDOWN_CONVERSATION_METADATA_FIELDS,
    KEY_MARKDOWN_MESSAGE_METADATA_FIELDS,
    KEY_MARKDOWN_STRUCTURED_METADATA_ENABLED,
    KEY_META_ENABLED,
    KEY_META_LIST,
    KEY_PROMPT_HEADINGS_ENABLED,
    KEY_SOURCES_ENABLED,
    KEY_THINKING_ENABLED,
    KEY_TIMESTAMP_24H,
    KEY_TIMESTAMP_ENABLED,
    KEY_TIMESTAMP_HTML,
    KEY_TIMESTAMP_MARKDOWN,
} from '../constants'
import { DEFAULT_MARKDOWN_CONVERSATION_METADATA_FIELDS, DEFAULT_MARKDOWN_MESSAGE_METADATA_FIELDS } from '../exporter/markdownMetadata'
import { useGMStorage } from '../hooks/useGMStorage'
import type { MarkdownConversationMetadataField, MarkdownMessageMetadataField } from '../exporter/markdownMetadata'

const defaultFormat = 'ChatGPT-{title}'
const defaultExportAllLimit = 200

/**
 * How Markdown and JSON (ZIP) exports carry images: inline data uris, left
 * out, or files in an `assets/` folder next to the export
 */
export type ImageMode = 'embed' | 'omit' | 'files'
export const defaultImageMode: ImageMode = 'embed'

export interface ExportMeta {
    name: string
    value: string
}

const defaultExportMetaList: ExportMeta[] = [
    { name: 'title', value: '{title}' },
    { name: 'source', value: '{source}' },
]

const SettingContext = createContext({
    format: defaultFormat,
    setFormat: (_: string) => {},

    enableTimestamp: false,
    setEnableTimestamp: (_: boolean) => {},
    timeStamp24H: false,
    setTimeStamp24H: (_: boolean) => {},
    enableTimestampHTML: false,
    setEnableTimestampHTML: (_: boolean) => {},
    enableTimestampMarkdown: false,
    setEnableTimestampMarkdown: (_: boolean) => {},

    enableMeta: false,
    setEnableMeta: (_: boolean) => {},
    exportMetaList: defaultExportMetaList,
    setExportMetaList: (_: ExportMeta[]) => {},
    enableMarkdownStructuredMetadata: true,
    setEnableMarkdownStructuredMetadata: (_: boolean) => {},
    markdownConversationMetadataFields: DEFAULT_MARKDOWN_CONVERSATION_METADATA_FIELDS,
    setMarkdownConversationMetadataFields: (_: MarkdownConversationMetadataField[]) => {},
    markdownMessageMetadataFields: DEFAULT_MARKDOWN_MESSAGE_METADATA_FIELDS,
    setMarkdownMessageMetadataFields: (_: MarkdownMessageMetadataField[]) => {},
    enableThinking: false,
    setEnableThinking: (_: boolean) => {},
    enableSources: true,
    setEnableSources: (_: boolean) => {},
    enablePromptHeadings: false,
    setEnablePromptHeadings: (_: boolean) => {},
    imageMode: defaultImageMode as ImageMode,
    setImageMode: (_: ImageMode) => {},
    enableFiles: false,
    setEnableFiles: (_: boolean) => {},
    exportAllLimit: defaultExportAllLimit,
    setExportAllLimit: (_: number) => {},
    resetDefault: () => {},
})

export const SettingProvider: FC = ({ children }) => {
    const [format, setFormat] = useGMStorage(KEY_FILENAME_FORMAT, defaultFormat)

    const [enableTimestamp, setEnableTimestamp] = useGMStorage(KEY_TIMESTAMP_ENABLED, false)
    const [timeStamp24H, setTimeStamp24H] = useGMStorage(KEY_TIMESTAMP_24H, false)
    const [enableTimestampHTML, setEnableTimestampHTML] = useGMStorage(KEY_TIMESTAMP_HTML, false)
    const [enableTimestampMarkdown, setEnableTimestampMarkdown] = useGMStorage(KEY_TIMESTAMP_MARKDOWN, false)

    const [enableMeta, setEnableMeta] = useGMStorage(KEY_META_ENABLED, false)

    const [exportMetaList, setExportMetaList] = useGMStorage(KEY_META_LIST, defaultExportMetaList)
    const [enableMarkdownStructuredMetadata, setEnableMarkdownStructuredMetadata] = useGMStorage(KEY_MARKDOWN_STRUCTURED_METADATA_ENABLED, true)
    const [markdownConversationMetadataFields, setMarkdownConversationMetadataFields] = useGMStorage(KEY_MARKDOWN_CONVERSATION_METADATA_FIELDS, DEFAULT_MARKDOWN_CONVERSATION_METADATA_FIELDS)
    const [markdownMessageMetadataFields, setMarkdownMessageMetadataFields] = useGMStorage(KEY_MARKDOWN_MESSAGE_METADATA_FIELDS, DEFAULT_MARKDOWN_MESSAGE_METADATA_FIELDS)
    const [enableThinking, setEnableThinking] = useGMStorage(KEY_THINKING_ENABLED, false)
    const [enableSources, setEnableSources] = useGMStorage(KEY_SOURCES_ENABLED, true)
    const [enablePromptHeadings, setEnablePromptHeadings] = useGMStorage(KEY_PROMPT_HEADINGS_ENABLED, false)
    const [imageMode, setImageMode] = useGMStorage<ImageMode>(KEY_IMAGE_MODE, defaultImageMode)
    const [enableFiles, setEnableFiles] = useGMStorage(KEY_FILES_ENABLED, false)
    const [exportAllLimit, setExportAllLimit] = useGMStorage(KEY_EXPORT_ALL_LIMIT, defaultExportAllLimit)

    const resetDefault = useCallback(() => {
        setFormat(defaultFormat)
        setEnableTimestamp(false)
        setEnableMeta(false)
        setExportMetaList(defaultExportMetaList)
        setEnableMarkdownStructuredMetadata(true)
        setMarkdownConversationMetadataFields(DEFAULT_MARKDOWN_CONVERSATION_METADATA_FIELDS)
        setMarkdownMessageMetadataFields(DEFAULT_MARKDOWN_MESSAGE_METADATA_FIELDS)
        setEnableThinking(false)
        setEnableSources(true)
        setEnablePromptHeadings(false)
        setImageMode(defaultImageMode)
        setEnableFiles(false)
        setExportAllLimit(defaultExportAllLimit)
    }, [
        setFormat,
        setEnableTimestamp,
        setEnableMeta,
        setExportMetaList,
        setEnableMarkdownStructuredMetadata,
        setMarkdownConversationMetadataFields,
        setMarkdownMessageMetadataFields,
        setEnableThinking,
        setEnableSources,
        setEnablePromptHeadings,
        setImageMode,
        setEnableFiles,
        setExportAllLimit,
    ])

    const value = useMemo(() => ({
        format,
        setFormat,

        enableTimestamp,
        setEnableTimestamp,
        timeStamp24H,
        setTimeStamp24H,
        enableTimestampHTML,
        setEnableTimestampHTML,
        enableTimestampMarkdown,
        setEnableTimestampMarkdown,

        enableMeta,
        setEnableMeta,
        exportMetaList,
        setExportMetaList,
        enableMarkdownStructuredMetadata,
        setEnableMarkdownStructuredMetadata,
        markdownConversationMetadataFields,
        setMarkdownConversationMetadataFields,
        markdownMessageMetadataFields,
        setMarkdownMessageMetadataFields,

        enableThinking,
        setEnableThinking,
        enableSources,
        setEnableSources,
        enablePromptHeadings,
        setEnablePromptHeadings,
        imageMode,
        setImageMode,
        enableFiles,
        setEnableFiles,

        exportAllLimit,
        setExportAllLimit,

        resetDefault,
    }), [
        format,
        setFormat,
        enableTimestamp,
        setEnableTimestamp,
        timeStamp24H,
        setTimeStamp24H,
        enableTimestampHTML,
        setEnableTimestampHTML,
        enableTimestampMarkdown,
        setEnableTimestampMarkdown,
        enableMeta,
        setEnableMeta,
        exportMetaList,
        setExportMetaList,
        enableMarkdownStructuredMetadata,
        setEnableMarkdownStructuredMetadata,
        markdownConversationMetadataFields,
        setMarkdownConversationMetadataFields,
        markdownMessageMetadataFields,
        setMarkdownMessageMetadataFields,
        enableThinking,
        setEnableThinking,
        enableSources,
        setEnableSources,
        enablePromptHeadings,
        setEnablePromptHeadings,
        imageMode,
        setImageMode,
        enableFiles,
        setEnableFiles,
        exportAllLimit,
        setExportAllLimit,
        resetDefault,
    ])

    return (
        <SettingContext.Provider value={value}>
            {children}
        </SettingContext.Provider>
    )
}

export const useSettingContext = () => useContext(SettingContext)
