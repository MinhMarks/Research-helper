
import React from 'react';

export class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null });
        if (this.props.onReset) {
            this.props.onReset();
        }
    };

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    padding: '2rem',
                    textAlign: 'center',
                    background: 'hsla(0, 70%, 50%, 0.1)',
                    color: 'hsl(0, 70%, 50%)',
                    borderRadius: '12px',
                    margin: '2rem',
                    border: '2px solid hsla(0, 70%, 50%, 0.2)'
                }}>
                    <h2>⚠️ Something went wrong</h2>
                    <p>The application encountered an error in this section.</p>
                    <details style={{ whiteSpace: 'pre-wrap', marginBottom: '1rem', cursor: 'pointer', textAlign: 'left', background: 'hsl(var(--color-bg-card))', padding: '10px', borderRadius: '8px' }}>
                        {this.state.error && this.state.error.toString()}
                    </details>

                    <button
                        onClick={this.handleReset}
                        style={{
                            padding: '10px 20px',
                            background: 'hsl(0, 70%, 50%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            fontSize: '1rem'
                        }}
                    >
                        🏠 Back to Home
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
