export function getSheetLink({
  sheetId,
  gid,
}: {
  sheetId: string;
  gid?: string
}) {
  const hash = gid ? `#gid=${gid}` : '';
  return `https://docs.google.com/spreadsheets/d/${sheetId}/edit${hash}`;
}