import { IsEnum, IsNotEmpty, IsString, ValidateIf } from 'class-validator';
import { DocumentStatus } from '../entities/verification-document.entity';

export class ExaminerDocumentDto {
  @IsEnum([DocumentStatus.APPROVED, DocumentStatus.REJECTED])
  status: DocumentStatus;

  @ValidateIf(
    (document: ExaminerDocumentDto) =>
      document.status === DocumentStatus.REJECTED,
  )
  @IsNotEmpty({ message: 'Le motif de rejet est obligatoire.' })
  @IsString()
  rejection_reason?: string;
}
