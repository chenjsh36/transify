import { google, sheets_v4 } from 'googleapis';

import { DriveAuthenticator } from '../../auth/driveAuthenticator';

export class GoogleSheetProvider {
  constructor(private authenticator: DriveAuthenticator) {}

  /**
   * From https://developers.google.com/sheets/api/guides/create?hl=en_US
   * Create a google spreadsheet
   * @param {string} title Spreadsheets title
   * @return {string} Created spreadsheets ID
   */
  async create(title: string) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const spreadsheet = await service.spreadsheets.create({
        requestBody: {
          properties: {
            title,
          },
        },
      });
      console.log(spreadsheet);
      return spreadsheet.data.spreadsheetId;
    } catch (e) {
      throw e;
    }
  }

  /**
   * Gets cell values from a Spreadsheet.
   * @param {string} spreadsheetId The spreadsheet ID.
   * @param {string} range The sheet range.
   * @return {obj} spreadsheet information
   */
  async getValues(spreadsheetId: string, range: string) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const result = await service.spreadsheets.values.get({
        spreadsheetId,
        range,
      });
      const numRows = result.data.values ? result.data.values.length : 0;
      console.log(`${numRows} rows retrieved.`);
      return result;
    } catch (err) {
      // TODO (developer) - Handle exception
      throw err;
    }
  }

  /**
   * Updates values in a Spreadsheet. From: https://developers.google.com/sheets/api/guides/values?hl=en_US#writing_to_a_single_range
   * @param {string} spreadsheetId The spreadsheet ID.
   * @param {string} range The range of values to update.
   * @param {object} valueInputOption Value update options.
   * @param {(string[])[]} resource A 2d array of values to update.
   * @return {obj} spreadsheet information
   */
  async update(spreadsheetId: string, range: string, valueInputOption: string, values: any[][]) {
    const auth = await this.authenticator.authenticate();
    const service: sheets_v4.Sheets = sheet(auth);
    try {
      const result = service.spreadsheets.values.update({
        spreadsheetId,
        range: range, // 'SPML-1!A1:B1',
        valueInputOption: valueInputOption, // 'RAW',
        requestBody: {
          values: values, // [['requst', 'body']],
        },
      });
      return result;
    } catch (e) {
      throw e;
    }
  }

  async append({
    spreadsheetId,
    range,
    valueInputOption,
    values,
  }: {
    spreadsheetId: string;
    range: string;
    valueInputOption: string;
    values: any[][];
  }) {
    const auth = await this.authenticator.authenticate();
    const service: sheets_v4.Sheets = sheet(auth);
    try {
      const result = service.spreadsheets.values.append({
        spreadsheetId,
        range,
        valueInputOption,
        requestBody: {
          values,
        },
      });
      console.log('append', result);
    } catch (e) {
      throw e;
    }
  }
}

function sheet(auth: any): sheets_v4.Sheets {
  const sheets: sheets_v4.Sheets = google.sheets({ version: 'v4', auth });
  return sheets;
}
