import '../styles/PermissionDialog.css';

export default function PermissionDialog({ permissionData, onApprove, onDeny }) {
    if (!permissionData) return null;

    return (
        <div className="permission-overlay">
            <div className="permission-dialog glass-lg fade-in">
                <div className="permission-header">
                    <div className="permission-icon">⚠️</div>
                    <h2 className="permission-title gradient-text">Permission Required</h2>
                </div>

                <div className="permission-body">
                    <div className="permission-detail">
                        <span className="detail-label">Action:</span>
                        <span className="detail-value">{permissionData.toolName}</span>
                    </div>

                    <div className="permission-detail">
                        <span className="detail-label">Risk Level:</span>
                        <span
                            className="detail-value badge"
                            style={{ background: permissionData.color }}
                        >
                            {permissionData.levelName}
                        </span>
                    </div>

                    <div className="permission-detail">
                        <span className="detail-label">Details:</span>
                        <pre className="detail-params glass">
                            {JSON.stringify(permissionData.params, null, 2)}
                        </pre>
                    </div>

                    <div className="permission-detail">
                        <span className="detail-label">Reversible:</span>
                        <span className={`detail-value ${permissionData.reversible ? 'text-success' : 'text-danger'}`}>
                            {permissionData.reversible ? 'Yes' : 'No'}
                        </span>
                    </div>
                </div>

                <div className="permission-actions">
                    <button
                        className="btn btn-danger"
                        onClick={() => onDeny(permissionData.cacheKey)}
                    >
                        Deny
                    </button>
                    <button
                        className="btn btn-success"
                        onClick={() => onApprove(permissionData.cacheKey)}
                    >
                        Approve
                    </button>
                </div>
            </div>
        </div>
    );
}
