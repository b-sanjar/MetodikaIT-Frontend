import { Component, type ErrorInfo, type ReactNode } from 'react'
import Button from './Button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">
          <h2 className="font-display text-xl font-semibold text-gray-900 dark:text-white">Sahifa ochilmadi</h2>
          <p className="mt-1.5 max-w-md text-sm text-gray-600 dark:text-gray-300">
            {this.state.error?.message || 'Kutilmagan xatolik yuz berdi. Sahifani qayta yuklang.'}
          </p>
          <Button onClick={this.handleReset} className="mt-5" size="sm">
            Sahifani qayta yuklash
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}

