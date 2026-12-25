import logging

logger = logging.getLogger(__name__)

def trigger_processing_pipeline(file_path: str, file_id: str):
    """
    Backend Processing Pipeline (Skeleton)
    Nhận file ifc, trích xuất thông tin, và đẩy vào hàng đợi xử lý.
    """
    logger.info(f"Triggering processing pipeline for file {file_id} at {file_path}")
    
    # 1. Trích xuất thông tin cơ bản (Metadata)
    metadata = extract_basic_info(file_path)
    logger.info(f"Extracted metadata: {metadata}")
    
    # 2. Đẩy vào message queue (RabbitMQ / Redis / Celery)
    push_to_queue("ifc_processing_queue", {
        "file_id": file_id,
        "file_path": file_path,
        "action": "parse_ifc"
    })
    
def extract_basic_info(file_path: str) -> dict:
    # Skeleton cho hàm trích xuất
    return {
        "schema": "IFC4",
        "size": "unknown"
    }

def push_to_queue(queue_name: str, payload: dict):
    # Skeleton cho hàm queue
    logger.info(f"Pushed to queue {queue_name}: {payload}")
