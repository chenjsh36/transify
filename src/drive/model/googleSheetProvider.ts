import * as os from 'os';
import { google, sheets_v4 } from 'googleapis';
import { window } from 'vscode';
import { TransifyKeyMap } from '../../apis/transify';

import { DriveAuthenticator } from '../../auth/driveAuthenticator';

export class GoogleSheetProvider {
  constructor(private authenticator: DriveAuthenticator) {}

  /**
   * From https://developers.google.com/sheets/api/guides/create?hl=en_US
   * Create a google spreadsheet
   * @param {string} title Spreadsheets title
   * @return {string} Created spreadsheets ID
   */
  async createSpreadsheet(title: string) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const res = await service.spreadsheets.create({
        requestBody: {
          properties: {
            title,
          },
        },
      });
      return res.data;
    } catch (e) {
      throw e;
    }
  }

  async getSpreadsheet(params: sheets_v4.Params$Resource$Spreadsheets$Get) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const res = await service.spreadsheets.get(params);
      return res.data;
    } catch (e) {
      throw e;
    }
  }

  async addSheet(params: { title: string; spreadsheetId: string }) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const res = await service.spreadsheets.batchUpdate({
        spreadsheetId: params.spreadsheetId,
        requestBody: {
          requests: [
            {
              addSheet: {
                properties: {
                  title: params.title,
                },
              },
            },
          ],
        },
      });
    } catch (e) {}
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
    return service.spreadsheets.values.append({
      spreadsheetId,
      range,
      valueInputOption,
      requestBody: {
        values,
      },
    });
  }

  getIdFromSheetTitle(sheetTitle?: string) {
    if (!sheetTitle) {
      return Date.now();
    }
    const id = +sheetTitle.split('-')?.[1];
    if (isNaN(id)) {
      return Date.now();
    }
    return id;
  }

  async appendTransifyKeys({
    spreadsheetId,
    resource,
    transifyKeyMap,
    sheetTitle,
  }: {
    spreadsheetId: string;
    resource: string;
    transifyKeyMap: TransifyKeyMap;
    sheetTitle?: string;
  }) {
    const auth = await this.authenticator.authenticate();
    const service: sheets_v4.Sheets = sheet(auth);

    let targetSheets: sheets_v4.Schema$Sheet[] = [];

    // 1. Check if spread sheet and sheet exist
    try {
      const spreadsheet = await service.spreadsheets.get({
        spreadsheetId,
      });
      targetSheets = spreadsheet?.data?.sheets ?? [];
    } catch (e: any) {
      window.showErrorMessage(`Get spread sheet [${spreadsheetId}] failed: ${e.message}`);
      throw e;
    }

    // 2. Add sheet and init sheet
    let ifSheetExist = targetSheets.some(item => item.properties?.title === sheetTitle);
    if (!ifSheetExist) {
      try {
        const newSheetId = this.getIdFromSheetTitle(sheetTitle);
        await service.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [
              // 创建 sheet 
              {
                addSheet: {
                  properties: {
                    title: sheetTitle,
                    sheetId: newSheetId,
                    index: 0,
                  },
                },
              },
              // 配置 header 行样式
              {
                repeatCell: {
                  range: {
                    sheetId: newSheetId,
                    startRowIndex: 0,
                    endRowIndex: 1,
                  },
                  cell: {
                    userEnteredFormat: {
                      backgroundColor: {
                        red: 0.0,
                        green: 0.0,
                        blue: 0.0,
                      },
                      
                      textFormat: {
                        foregroundColor: {
                          red: 1.0,
                          green: 1.0,
                          blue: 1.0,
                        },
                        fontSize: 12,
                        bold: true,
                      },
                    },
                  },
                  fields: 'userEnteredFormat(backgroundColor,textFormat)',
                },
              },
              // 配置整个 sheet 的样式
              {
                repeatCell: {
                  range: {
                    sheetId: newSheetId,
                  },
                  cell: {
                    userEnteredFormat: {
                      horizontalAlignment: 'LEFT',
                      verticalAlignment: 'TOP',
                      wrapStrategy: 'WRAP',
                    }
                  },
                  fields: 'userEnteredFormat(horizontalAlignment,verticalAlignment,wrapStrategy)',
                }
              },
              // 固定第一行
              {
                updateSheetProperties: {
                  properties: {
                    sheetId: newSheetId,
                    gridProperties: {
                      frozenRowCount: 1,
                    },
                  },
                  fields: 'gridProperties.frozenRowCount',
                },
              },
              // 更新 key 列的宽度
              {
                updateDimensionProperties: {
                  range: {
                    sheetId: newSheetId,
                    dimension: 'COLUMNS',
                    startIndex: 0,
                    endIndex: 1,
                  },
                  properties: {
                    pixelSize: 200,
                  },
                  fields: 'pixelSize',
                },
              },
              // 更新 resource 列的宽度              
              {
                updateDimensionProperties: {
                  range: {
                    sheetId: newSheetId,
                    dimension: 'COLUMNS',
                    startIndex: 1,
                    endIndex: 2,
                  },
                  properties: {
                    pixelSize: 100,
                  },
                  fields: 'pixelSize',
                },
              },
              // 更新 content 列的宽度              
              {
                updateDimensionProperties: {
                  range: {
                    sheetId: newSheetId,
                    dimension: 'COLUMNS',
                    startIndex: 2,
                    endIndex: 3,
                  },
                  properties: {
                    pixelSize: 300,
                  },
                  fields: 'pixelSize',
                },
              },
              // 更新 devs 列的宽度
              {
                updateDimensionProperties: {
                  range: {
                    sheetId: newSheetId,
                    dimension: 'COLUMNS',
                    startIndex: 3,
                    endIndex: 4,
                  },
                  properties: {
                    pixelSize: 230,
                  },
                  fields: 'pixelSize',
                },
              },
              // 更新 update time 列的宽度
              {
                updateDimensionProperties: {
                  range: {
                    sheetId: newSheetId,
                    dimension: 'COLUMNS',
                    startIndex: 4,
                    endIndex: 5,
                  },
                  properties: {
                    pixelSize: 180,
                  },
                  fields: 'pixelSize',
                },
              },
            ],
          },
        });
        window.showInformationMessage(
          `Add sheet [${sheetTitle}] to spread sheet [${spreadsheetId}] success`
        );
      } catch (e: any) {
        window.showErrorMessage(
          `Add sheet [${sheetTitle}] to spread sheet [${spreadsheetId}] failed: ${e.message}`
        );
        throw e;
      }
    }

    // 3. append values
    const range = `${sheetTitle}!A1:E1`;
    const resourceUrl = `https://transify.sea.com/resources/${resource}`;
    const values: any[][] = ifSheetExist
      ? []
      : [['key', 'resource', 'content', 'devs', 'update time']];
    const date = new Date().toLocaleString();
    const username = os.userInfo().username;
    Object.keys(transifyKeyMap).forEach(key => {
      const content = transifyKeyMap[key];
      values.push([key, resourceUrl, content, username, date]);
    });
    try {
      await this.append({
        spreadsheetId,
        range,
        valueInputOption: 'RAW',
        values,
      });
      window.showInformationMessage(
        `Sync transify keys [${Object.keys(transifyKeyMap).join(
          ', '
        )}] to spread sheet [${spreadsheetId}] title [${sheetTitle}] success`
      );
    } catch (e: any) {
      window.showErrorMessage(
        `Sync transify keys [${Object.keys(transifyKeyMap).join(
          ', '
        )}] to spread sheet [${spreadsheetId}] title [${sheetTitle}] failed: ${e.message}`
      );
      throw e;
    }
  }
}

function sheet(auth: any): sheets_v4.Sheets {
  const sheets: sheets_v4.Sheets = google.sheets({ version: 'v4', auth });
  return sheets;
}
