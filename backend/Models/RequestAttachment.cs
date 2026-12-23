using System.ComponentModel.DataAnnotations;

namespace AutomationHub.Api.Models;

public class RequestAttachment
{
    public int Id { get; set; }
    public int AutomationRequestId { get; set; }

    [Required]
    public string RequestCode { get; set; } = string.Empty;

    [Required]
    public string FileName { get; set; } = string.Empty;

    [Required]
    public string StoredFileName { get; set; } = string.Empty;

    public string ContentType { get; set; } = "application/octet-stream";
    public long SizeBytes { get; set; }
    public string AttachmentKind { get; set; } = "request"; // request | solution
    public string UploadedBy { get; set; } = string.Empty;
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}
