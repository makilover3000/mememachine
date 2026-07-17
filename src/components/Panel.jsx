import { forwardRef } from 'react';

/**
 * A rusted-metal panel with a barnacle border and bolts at the four corners.
 * Used for the webcam frame, slot machine, churner body, etc.
 */
const Panel = forwardRef(function Panel(
  { children, className = '', bolts = true, style, ...rest },
  ref
) {
  return (
    <div ref={ref} className={`metal-panel ${className}`} style={style} {...rest}>
      {bolts && (
        <>
          <span className="bolt" style={{ top: 8, left: 8 }} />
          <span className="bolt" style={{ top: 8, right: 8 }} />
          <span className="bolt" style={{ bottom: 8, left: 8 }} />
          <span className="bolt" style={{ bottom: 8, right: 8 }} />
        </>
      )}
      {children}
    </div>
  );
});

export default Panel;
