export type AuditLogState = {
  byContact: AuditLogListMap;
  byLease: AuditLogListMap;
  isFetchingByContact: AuditLogIsFetchingMap;
  isFetchingByLease: AuditLogIsFetchingMap;
};
export type AuditLogList = any;
export type AuditLogListMap = Record<string, AuditLogList>;
export type AuditLogIsFetchingMap = Record<string, boolean>;
