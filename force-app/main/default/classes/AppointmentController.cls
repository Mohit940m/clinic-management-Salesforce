public with sharing class AppointmentController {
    
    @AuraEnabled(cacheable=true)
    public static List<Doctor__c> getDoctors() {
        try {
            return [SELECT Id, Doctor_Name__c, Specialization__c, 
                    Experience__c, Fees__c, Availability__c 
                    FROM Doctor__c 
                    WHERE Availability__c != null
                    ORDER BY Doctor_Name__c];
        } catch (Exception e) {
            throw new AuraHandledException('Error fetching doctors: ' + e.getMessage());
        }
    }
    
    @AuraEnabled(cacheable=true)
    public static List<Patient__c> getPatients() {
        try {
            return [SELECT Id, Name, Age__c, Gender__c, Phone__c, Blood_Group__c
                    FROM Patient__c 
                    ORDER BY Name];
        } catch (Exception e) {
            throw new AuraHandledException('Error fetching patients: ' + e.getMessage());
        }
    }
    
    @AuraEnabled
    public static String bookAppointment(String appointmentData) {
        try {
            Map<String, Object> dataMap = (Map<String, Object>) JSON.deserializeUntyped(appointmentData);
            
            // Validate required fields
            if (!dataMap.containsKey('patientId') || String.isBlank((String)dataMap.get('patientId'))) {
                throw new AuraHandledException('Patient is required');
            }
            if (!dataMap.containsKey('doctorId') || String.isBlank((String)dataMap.get('doctorId'))) {
                throw new AuraHandledException('Doctor is required');
            }
            if (!dataMap.containsKey('appointmentDate') || String.isBlank((String)dataMap.get('appointmentDate'))) {
                throw new AuraHandledException('Appointment date is required');
            }
            if (!dataMap.containsKey('appointmentTime') || String.isBlank((String)dataMap.get('appointmentTime'))) {
                throw new AuraHandledException('Appointment time is required');
            }
            
            // Create appointment record
            Appointment__c newAppointment = new Appointment__c();
            newAppointment.Patient__c = (String) dataMap.get('patientId');
            newAppointment.Doctor__c = (String) dataMap.get('doctorId');
            
            // Handle date field
            String dateStr = (String) dataMap.get('appointmentDate');
            Date appointmentDate = Date.valueOf(dateStr);
            newAppointment.Appointment_Date__c = appointmentDate;
            
            // Handle time field - combine date and time into DateTime
            String timeStr = (String) dataMap.get('appointmentTime');
            if (String.isNotBlank(timeStr)) {
                // Parse time string (format: HH:mm)
                List<String> timeParts = timeStr.split(':');
                Integer hour = Integer.valueOf(timeParts[0]);
                Integer minute = Integer.valueOf(timeParts[1]);
                
                // Create DateTime from date and time
                Time appointmentTime = Time.newInstance(hour, minute, 0, 0);
                DateTime appointmentDateTime = DateTime.newInstance(appointmentDate, appointmentTime);
                newAppointment.Appointment_Time__c = appointmentDateTime;
            }
            
            newAppointment.Status__c = 'Scheduled';
            
            insert newAppointment;
            
            return newAppointment.Id;
        } catch (Exception e) {
            throw new AuraHandledException('Error booking appointment: ' + e.getMessage());
        }
    }
    
}