import { useEffect, useState } from 'react';

// Keeps a confirmation step open only while the server preview it was based on is unchanged.
export default function useCloseConfirmation(preview) {
  const [state, setState] = useState({ open: false, snapshot: '' });

  useEffect(() => {
    if (
      state.open &&
      state.snapshot &&
      preview &&
      JSON.stringify(preview) !== state.snapshot
    ) {
      setState({ open: false, snapshot: '' });
    }
  }, [state, preview]);

  return {
    open: state.open,
    begin: (latestPreview) =>
      setState({ open: true, snapshot: JSON.stringify(latestPreview) }),
    close: () => setState({ open: false, snapshot: '' }),
  };
}
