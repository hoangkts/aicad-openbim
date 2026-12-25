import pytest
from unittest.mock import patch
from apps.api.domain.processing import trigger_processing_pipeline, extract_basic_info

def test_extract_basic_info():
    result = extract_basic_info("dummy.ifc")
    assert result["schema"] == "IFC4"
    assert result["size"] == "unknown"

@patch('apps.api.domain.processing.push_to_queue')
def test_trigger_processing_pipeline(mock_push):
    trigger_processing_pipeline("dummy_path.ifc", "file_123")
    mock_push.assert_called_once_with("ifc_processing_queue", {
        "file_id": "file_123",
        "file_path": "dummy_path.ifc",
        "action": "parse_ifc"
    })
