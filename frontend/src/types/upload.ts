export type SupportedExtension = 'pdf' | 'docx';

export interface PickedDocument {
  uri: string;
  name: string;
  size: number | null;
  mimeType: string;
  extension: SupportedExtension;
}

export type JobDescriptionMode = 'text' | 'file';

export interface AnalysisDraft {
  resumeFile: PickedDocument | null;
  jdMode: JobDescriptionMode;
  jdText: string;
  jdFile: PickedDocument | null;
  aiProcessingConsent: boolean;
}
