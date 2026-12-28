'use client'

import { useEffect, useState } from 'react'
import { LearningSyncStatus, useLearningSync } from './LearnerDataProvider'
import { useProgressRecords } from './ProgressRecordsContext'
import LearningDataNotice from './LearningDataNotice'

export default function ProgressDataTools() {
  const { owner, loaded, exportProgress, exportNotice } = useProgressRecords()
  const sync = useLearningSync()
  const [ownsDeviceHistory, setOwnsDeviceHistory] = useState(false)

  useEffect(() => setOwnsDeviceHistory(false), [owner])

  return (
    <div className="progress-data-tools settings-container">
      <section
        className="learning-topic"
        aria-labelledby="progress-data-saving-heading"
      >
        <h2 id="progress-data-saving-heading">Saving & recovery</h2>
        <LearningSyncStatus />
        <LearningDataNotice linkToData={false} announceStatus={false} />
      </section>

      {sync.importAvailable && (
        <section
          className="learning-history-import"
          aria-labelledby="progress-data-import-heading"
        >
          <h2 id="progress-data-import-heading">
            Earlier history on this browser
          </h2>
          <p>
            Earlier unassigned activities may belong to someone else who used
            this device. Import only your own work. Existing account checkpoints
            are kept.
          </p>
          <label>
            <input
              type="checkbox"
              checked={ownsDeviceHistory}
              onChange={(event) => setOwnsDeviceHistory(event.target.checked)}
            />{' '}
            These earlier activities are mine.
          </label>
          <button
            type="button"
            className="rr-button-secondary"
            disabled={
              !loaded ||
              !ownsDeviceHistory ||
              sync.state === 'loading' ||
              sync.state === 'saving'
            }
            onClick={() => void sync.importHistory()}
          >
            Import my earlier history
          </button>
        </section>
      )}

      <section
        className="learning-topic"
        aria-labelledby="progress-data-export-heading"
      >
        <h2 id="progress-data-export-heading">Download your progress</h2>
        <p>
          Save a copy of your learning records and recovery data from{' '}
          {owner ? 'your account and this device' : 'this device'}.
        </p>
        <button
          type="button"
          className="rr-button-secondary"
          disabled={!loaded}
          onClick={() => void exportProgress()}
        >
          Export progress
        </button>
        {exportNotice ? <p role="status">{exportNotice}</p> : null}
      </section>
    </div>
  )
}
