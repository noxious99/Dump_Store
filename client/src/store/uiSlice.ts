import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from './store'

// App-wide UI state that more than one screen needs. No DOM in here, so it
// moves to the RN app as is.

/** What the Add sheet opens on. */
export type AddType = 'expense' | 'income' | 'goal' | 'iou'

interface UiState {
  addOpen: boolean
  addType: AddType
  /** Bumped after every write; screens refetch when it changes. */
  dataVersion: number
}

const initialState: UiState = {
  addOpen: false,
  addType: 'expense',
  dataVersion: 0,
}

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openAdd: (state, action: PayloadAction<AddType | undefined>) => {
      state.addType = action.payload ?? 'expense'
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
