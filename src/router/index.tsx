import App from '@/App'
import { lazy } from 'react'
import { Navigate, createBrowserRouter, useLocation } from 'react-router-dom'

const LegacyCircleRedirect = () => {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: '/xy-club', search, hash }} replace />
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        path: 'question-bank',
        Component: lazy(() => import('@views/question-bank'))
      },
      {
        path: 'brush-question/:id',
        // element: <BrushQuestions />
        Component: lazy(() => import('@views/brush-questions'))
      },
      {
        path: 'upload-question',
        // element: <UploadQuestions />
        Component: lazy(() => import('@views/upload-questions'))
      },
      {
        path: 'login',
        // element: <Login />
        Component: lazy(() => import('@views/login'))
      },
      {
        path: 'user-info',
        // element: <UserInfo />
        Component: lazy(() => import('@views/user-info'))
      },
      {
        path: 'search-detail',
        Component: lazy(() => import('@views/search-details'))
      },
      {
        path: 'personal-center/model-config',
        Component: lazy(() => import('@views/personal-center/model-config'))
      },
      {
        path: 'personal-center/:tab',
        Component: lazy(() => import('@views/personal-center'))
      },
      {
        path: 'practise-questions',
        Component: lazy(() => import('@views/practise/practise-questions'))
      },
      {
        path: 'practise-detail/:setId/:practiceId?',
        Component: lazy(() => import('@views/practise/practise-details/index.jsx'))
      },
      {
        path: 'practise-analytic/:id',
        Component: lazy(() => import('@views/practise/practise-analytic'))
      },
      {
        path: 'xy-club',
        Component: lazy(() => import('@views/chicken-circle'))
      },
      {
        path: 'jichi-club',
        Component: LegacyCircleRedirect
      },
      {
        path: 'inter-list',
        Component: lazy(() => import('@views/mock-interview'))
      },
      {
        path: 'inter-history',
        Component: lazy(() => import('@views/mock-interview/mock-history'))
      },
      {
        path: 'inter-detail/:id',
        Component: lazy(() => import('@views/mock-interview/mock-detail'))
      }
    ]
  }
])

export default router
