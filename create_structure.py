import os

base_dir = "d:\\PROJECT\\NHAI"

directories = [
    "frontend/assets/images",
    "frontend/assets/icons",
    "frontend/assets/animations",
    "frontend/src/screens",
    "frontend/src/components",
    "frontend/src/navigation",
    "frontend/src/features/camera",
    "frontend/src/features/liveness",
    "frontend/src/features/attendance",
    "frontend/src/features/trust",
    "frontend/src/features/sync",
    "frontend/src/database",
    "frontend/src/api",
    "frontend/src/store",
    "frontend/src/hooks",
    "frontend/src/utils",
    "frontend/src/types",
    "backend/app/api",
    "backend/app/services",
    "backend/app/models",
    "backend/app/schemas",
    "backend/app/repositories",
    "backend/app/database",
    "backend/app/utils"
]

files = [
    "frontend/src/screens/SplashScreen.tsx",
    "frontend/src/screens/LoginScreen.tsx",
    "frontend/src/screens/DashboardScreen.tsx",
    "frontend/src/screens/FaceCaptureScreen.tsx",
    "frontend/src/screens/BlinkChallengeScreen.tsx",
    "frontend/src/screens/AttendanceScreen.tsx",
    "frontend/src/screens/AttendanceHistoryScreen.tsx",
    "frontend/src/screens/TrustScoreScreen.tsx",
    
    "frontend/src/components/CameraPreview.tsx",
    "frontend/src/components/FaceOverlay.tsx",
    "frontend/src/components/TrustScoreCard.tsx",
    "frontend/src/components/AttendanceCard.tsx",
    "frontend/src/components/Loader.tsx",
    "frontend/src/components/CustomButton.tsx",
    
    "frontend/src/navigation/AppNavigator.tsx",
    "frontend/src/navigation/AuthNavigator.tsx",
    
    "frontend/src/features/camera/CameraService.ts",
    "frontend/src/features/camera/FaceDetectionService.ts",
    
    "frontend/src/features/liveness/BlinkDetection.ts",
    "frontend/src/features/liveness/LivenessService.ts",
    
    "frontend/src/features/attendance/AttendanceService.ts",
    "frontend/src/features/attendance/AttendanceRepository.ts",
    
    "frontend/src/features/trust/TrustScoreEngine.ts",
    "frontend/src/features/trust/RiskCalculator.ts",
    
    "frontend/src/features/sync/SyncManager.ts",
    "frontend/src/features/sync/QueueManager.ts",
    
    "frontend/src/database/SQLiteProvider.ts",
    "frontend/src/database/EmployeeRepository.ts",
    "frontend/src/database/AttendanceRepository.ts",
    "frontend/src/database/TrustRepository.ts",
    
    "frontend/src/api/apiClient.ts",
    "frontend/src\api/attendanceApi.ts",
    "frontend/src/api/dashboardApi.ts",
    
    "frontend/src/store/authStore.ts",
    "frontend/src/store/attendanceStore.ts",
    "frontend/src/store/trustStore.ts",
    
    "frontend/src/hooks/useCamera.ts",
    "frontend/src/hooks/useSQLite.ts",
    "frontend/src/hooks/useNetwork.ts",
    
    "frontend/src/utils/constants.ts",
    "frontend/src/utils/helpers.ts",
    "frontend/src/utils/validators.ts",
    
    "frontend/src/types/Employee.ts",
    "frontend/src/types/Attendance.ts",
    "frontend/src/types/TrustScore.ts",
    
    "frontend/App.tsx",
    "frontend/index.ts",
    "frontend/app.json",
    "frontend/package.json",
    "frontend/tsconfig.json",
    
    "backend/app/api/attendance.py",
    "backend/app/api/dashboard.py",
    "backend/app/api/sync.py",
    
    "backend/app/services/attendance_service.py",
    "backend/app/services/trust_service.py",
    "backend/app/services/analytics_service.py",
    "backend/app/services/sync_service.py",
    
    "backend/app/models/employee.py",
    "backend/app/models/attendance.py",
    "backend/app/models/trust_log.py",
    
    "backend/app/schemas/attendance_schema.py",
    "backend/app\schemas/employee_schema.py",
    "backend/app/schemas/trust_schema.py",
    
    "backend/app/repositories/attendance_repository.py",
    "backend/app/repositories/employee_repository.py",
    "backend/app/repositories/trust_repository.py",
    
    "backend/app/database/dynamodb.py",
    
    "backend/app/utils/constants.py",
    "backend/app/utils/logger.py",
    "backend/app/utils/helpers.py",
    
    "backend/main.py",
    "backend/requirements.txt",
    "backend/.env"
]

for d in directories:
    os.makedirs(os.path.join(base_dir, d), exist_ok=True)

for f in files:
    open(os.path.join(base_dir, f), 'a').close()
