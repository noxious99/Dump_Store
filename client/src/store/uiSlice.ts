import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from './store'

// App-wide UI state that more than one screen needs. No DOM in here, so it
// moves to the RN app as is.

/** What the Add sheet opens on. */
export type AddType = 'expense' | 'income' | 'goal' | 'iou'

export interface AddRequest {
  type: AddType
  /** Already filled in when the sheet opens. */
  amount?: number
  /** Text to read entries from, like a message shared from another app. */
  text?: string
}

interface UiState {
  addOpen: boolean
  add: AddRequest
  /** Bumped after every write; screens refetch when it changes. */
  dataVersion: number
}

const initialState: UiState = {
  addOpen: false,
  add: { type: 'expense' },
  dataVersion: 0,
}

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openAdd: (state, action: PayloadAction<AddType | AddRequest | undefined>) => {
      const request = action.payload ?? 'expense'
      state.add = typeof request === 'string' ? { type: request } : request
      state.addOpen = true
    },
    closeAdd: (state) => {
      state.addOpen = false
    },
    dataChanged: (state) => {
      state.dataVersion += 1
    },
  },
})

export const { openAdd, closeAdd, dataChanged } = uiSlice.actions
export const selectAdd = (state: RootState) => state.ui
export const selectDataVersion = (state: RootState) => state.ui.dataVersion
