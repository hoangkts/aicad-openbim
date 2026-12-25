import json
import xml.etree.ElementTree as ET
import uuid
import zipfile
import io
from typing import List, Dict

class BCFExporter:
    """
    Exports issues to BCF standard format (BCF XML / bcfzip).
    """
    def __init__(self):
        pass

    def create_bcf_topic_xml(self, topic: Dict) -> ET.Element:
        """Create markup.bcf XML element for a topic."""
        markup = ET.Element("Markup")
        
        topic_el = ET.SubElement(markup, "Topic", Guid=str(uuid.uuid4()))
        title_el = ET.SubElement(topic_el, "Title")
        title_el.text = topic.get("title", "No Title")
        
        desc_el = ET.SubElement(topic_el, "Description")
        desc_el.text = topic.get("description", "")
        
        type_el = ET.SubElement(topic_el, "TopicType")
        type_el.text = topic.get("topic_type", "Issue")
        
        status_el = ET.SubElement(topic_el, "TopicStatus")
        status_el.text = topic.get("topic_status", "Open")
        
        priority_el = ET.SubElement(topic_el, "Priority")
        priority_el.text = topic.get("priority", "Medium")

        return markup

    def export_to_bcfzip(self, topics: List[Dict], filename: str):
        """
        Exports a list of topic dictionaries to a .bcfzip file.
        """
        with zipfile.ZipFile(filename, "w", zipfile.ZIP_DEFLATED) as bcfzip:
            # Add bcf.version
            bcfzip.writestr("bcf.version", '<?xml version="1.0" encoding="UTF-8"?><Version VersionId="3.0"/>')
            
            for index, topic in enumerate(topics):
                topic_guid = str(uuid.uuid4())
                folder_name = topic_guid
                
                # markup.bcf
                markup_root = self.create_bcf_topic_xml(topic)
                # Overwrite Guid
                markup_root.find("Topic").set("Guid", topic_guid)
                
                xml_str = ET.tostring(markup_root, encoding="utf-8", xml_declaration=True)
                bcfzip.writestr(f"{folder_name}/markup.bcf", xml_str)

    def export_to_json(self, topics: List[Dict]) -> str:
        """
        Exports to BCF API compatible JSON format.
        """
        return json.dumps(topics, indent=2)
