# Changelog

All notable changes to this project will be documented in this file.

## [1.0.3]

### Fixed

- Fixed issue where TypeScript interface generation failed when endpoint summary contains Korean characters
- 엔드포인트 summary에 한글 포함되어 있을 시 ts interface 생성되지 않는 문제 수정

- Fixed issue where TypeScript interface was generated twice
- ts interface 두개 생성되는 문제 수정

### Added

- Added TypeScript interface generation for query parameters
- query parameter에 대한 인터페이스 생성 추가

- Added notation for nullable values in TypeScript interfaces
- nullable 값에 대한 표기 추가
